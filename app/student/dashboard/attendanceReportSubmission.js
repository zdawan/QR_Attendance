"use client";

export const SUBMISSION_STATUS = Object.freeze({
  IDLE: "idle",
  PREPARING: "preparing",
  VALIDATING: "validating",
  UPLOADING: "uploading",
  SUBMITTING: "submitting",
  PROCESSING: "processing",
  SUCCESS: "success",
  FAILED: "failed",
  RETRYING: "retrying",
  CANCELLED: "cancelled",
  OFFLINE: "offline",
  DUPLICATE: "duplicate",
});

export const SUBMISSION_EVENTS = Object.freeze({
  START: "start",
  PREPARE: "prepare",
  VALIDATE: "validate",
  UPLOAD_PROGRESS: "upload-progress",
  SUBMIT: "submit",
  PROCESS: "process",
  SUCCESS: "success",
  FAILURE: "failure",
  RETRY: "retry",
  CANCEL: "cancel",
  RESET: "reset",
  OFFLINE: "offline",
  ONLINE: "online",
  DUPLICATE: "duplicate",
});

export const SUBMISSION_PHASES = Object.freeze([
  SUBMISSION_STATUS.PREPARING,
  SUBMISSION_STATUS.VALIDATING,
  SUBMISSION_STATUS.UPLOADING,
  SUBMISSION_STATUS.SUBMITTING,
  SUBMISSION_STATUS.PROCESSING,
]);

export const SUBMISSION_LIMITS = Object.freeze({
  MAX_RETRIES: 3,
  BASE_RETRY_DELAY: 700,
  MAX_RETRY_DELAY: 12000,
  REQUEST_TIMEOUT: 30000,
  MAX_ERROR_LENGTH: 800,
  MAX_RESPONSE_ID: 240,
  MAX_ATTACHMENTS: 20,
  MAX_ATTACHMENT_SIZE: 100 * 1024 * 1024,
  MAX_TOTAL_SIZE: 250 * 1024 * 1024,
  MAX_PROGRESS: 100,
});

const isObject = (value) => value !== null && typeof value === "object";
const isPlainObject = (value) => isObject(value) && !Array.isArray(value);
const text = (value, fallback = "") => (value === null || value === undefined ? fallback : String(value));
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const integer = (value, fallback = 0) => Math.floor(number(value, fallback));
const bool = (value, fallback = false) => value === undefined ? fallback : Boolean(value);
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const timestamp = () => Date.now();
const id = (prefix = "submission") => `${prefix}-${timestamp()}-${Math.random().toString(36).slice(2, 9)}`;
const clone = (value) => {
  if (typeof structuredClone === "function") {
    try { return structuredClone(value); } catch { /* fallback below */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
};
const trimError = (value) => text(value, "Submission failed.").slice(0, SUBMISSION_LIMITS.MAX_ERROR_LENGTH);
const unique = (values) => [...new Set(values.filter(Boolean))];

export const createSubmissionId = (provided) => text(provided, id()).slice(0, 180);

export const normalizeSubmissionError = (error, fallbackCode = "unknown") => {
  const source = isPlainObject(error) ? error : {};
  const status = integer(source.status || source.statusCode, 0);
  const code = text(source.code || source.name, fallbackCode).slice(0, 100).toLowerCase();
  const message = trimError(source.message || source.error || error);
  const retryable = source.retryable === undefined ? isRetryableStatus(status, code) : Boolean(source.retryable);
  return {
    code,
    message,
    status,
    retryable,
    offline: bool(source.offline, code === "offline"),
    cancelled: bool(source.cancelled, code === "aborterror" || code === "cancelled"),
    fieldErrors: isPlainObject(source.fieldErrors) ? source.fieldErrors : {},
    requestId: text(source.requestId || source.request_id, "").slice(0, 180),
    timestamp: timestamp(),
  };
};

export const isRetryableStatus = (status, code = "") => {
  if ([408, 425, 429, 500, 502, 503, 504].includes(integer(status))) return true;
  return ["networkerror", "timeout", "offline", "fetcherror", "servererror", "gatewayerror"].includes(text(code).toLowerCase());
};

export const isRecoverableError = (error) => {
  const normalized = normalizeSubmissionError(error);
  return normalized.retryable || normalized.offline || normalized.cancelled;
};

export const createProgress = (status = SUBMISSION_STATUS.IDLE, value = 0, message = "") => ({
  status,
  value: clamp(number(value, 0), 0, SUBMISSION_LIMITS.MAX_PROGRESS),
  message: text(message).slice(0, 240),
  updatedAt: timestamp(),
});

export const getPhaseProgress = (status) => ({
  [SUBMISSION_STATUS.IDLE]: 0,
  [SUBMISSION_STATUS.PREPARING]: 10,
  [SUBMISSION_STATUS.VALIDATING]: 25,
  [SUBMISSION_STATUS.UPLOADING]: 50,
  [SUBMISSION_STATUS.SUBMITTING]: 70,
  [SUBMISSION_STATUS.PROCESSING]: 90,
  [SUBMISSION_STATUS.SUCCESS]: 100,
  [SUBMISSION_STATUS.FAILED]: 0,
  [SUBMISSION_STATUS.RETRYING]: 15,
  [SUBMISSION_STATUS.CANCELLED]: 0,
  [SUBMISSION_STATUS.OFFLINE]: 0,
  [SUBMISSION_STATUS.DUPLICATE]: 0,
}[status] || 0);

export const getStatusLabel = (status) => ({
  [SUBMISSION_STATUS.IDLE]: "Ready to submit",
  [SUBMISSION_STATUS.PREPARING]: "Preparing report",
  [SUBMISSION_STATUS.VALIDATING]: "Validating report",
  [SUBMISSION_STATUS.UPLOADING]: "Uploading attachments",
  [SUBMISSION_STATUS.SUBMITTING]: "Submitting report",
  [SUBMISSION_STATUS.PROCESSING]: "Processing report",
  [SUBMISSION_STATUS.SUCCESS]: "Report submitted",
  [SUBMISSION_STATUS.FAILED]: "Submission failed",
  [SUBMISSION_STATUS.RETRYING]: "Retrying submission",
  [SUBMISSION_STATUS.CANCELLED]: "Submission cancelled",
  [SUBMISSION_STATUS.OFFLINE]: "Waiting for connection",
  [SUBMISSION_STATUS.DUPLICATE]: "Submission already started",
}[status] || "Submission status unknown");

export const getStatusTone = (status) => ({
  [SUBMISSION_STATUS.IDLE]: "neutral",
  [SUBMISSION_STATUS.PREPARING]: "info",
  [SUBMISSION_STATUS.VALIDATING]: "info",
  [SUBMISSION_STATUS.UPLOADING]: "info",
  [SUBMISSION_STATUS.SUBMITTING]: "info",
  [SUBMISSION_STATUS.PROCESSING]: "info",
  [SUBMISSION_STATUS.SUCCESS]: "success",
  [SUBMISSION_STATUS.FAILED]: "danger",
  [SUBMISSION_STATUS.RETRYING]: "warning",
  [SUBMISSION_STATUS.CANCELLED]: "neutral",
  [SUBMISSION_STATUS.OFFLINE]: "warning",
  [SUBMISSION_STATUS.DUPLICATE]: "warning",
}[status] || "neutral");

export const createInitialSubmissionState = (options = {}) => {
  const submissionId = createSubmissionId(options.submissionId);
  return {
    id: submissionId,
    status: SUBMISSION_STATUS.IDLE,
    phase: SUBMISSION_STATUS.IDLE,
    progress: createProgress(SUBMISSION_STATUS.IDLE),
    attempts: 0,
    retryCount: 0,
    maxRetries: clamp(integer(options.maxRetries, SUBMISSION_LIMITS.MAX_RETRIES), 0, 10),
    startedAt: 0,
    completedAt: 0,
    lastUpdatedAt: timestamp(),
    response: null,
    error: null,
    validationErrors: [],
    fieldErrors: {},
    announcement: "Ready to submit report.",
    canRetry: false,
    canCancel: false,
    canReset: false,
    isBusy: false,
    isOnline: options.isOnline !== false,
    duplicateOf: "",
    requestKey: text(options.requestKey, "").slice(0, 180),
    upload: { total: 0, completed: 0, failed: 0, bytes: 0, totalBytes: 0 },
    history: [],
  };
};

export const normalizeResponse = (response) => {
  const source = isPlainObject(response) ? response : {};
  return {
    ok: source.ok !== false,
    id: text(source.id || source.issueId || source.ticketId, "").slice(0, SUBMISSION_LIMITS.MAX_RESPONSE_ID),
    message: text(source.message || source.detail, "Report submitted successfully.").slice(0, 500),
    url: text(source.url || source.location, "").slice(0, 1000),
    status: integer(source.status, 0),
    data: isPlainObject(source.data) ? source.data : null,
    requestId: text(source.requestId || source.request_id, "").slice(0, 180),
    receivedAt: timestamp(),
  };
};

export const normalizeValidationResult = (result) => {
  if (result === true) return { valid: true, errors: [], fieldErrors: {} };
  if (result === false || result === undefined || result === null) return { valid: false, errors: [{ code: "invalid", message: "Check the required report fields." }], fieldErrors: {} };
  const source = isPlainObject(result) ? result : {};
  const errors = Array.isArray(source.errors) ? source.errors.map((error) => normalizeSubmissionError(error, "validation")) : [];
  const fieldErrors = isPlainObject(source.fieldErrors) ? source.fieldErrors : {};
  return { valid: source.valid !== false && errors.length === 0, errors, fieldErrors };
};

export const createSubmissionHistoryItem = (event, state, details = {}) => ({
  id: id("event"),
  event: text(event, "unknown").slice(0, 80),
  status: state.status,
  phase: state.phase,
  timestamp: timestamp(),
  message: text(details.message, "").slice(0, 240),
  attempt: state.attempts,
});

const appendHistory = (state, event, details = {}) => ({
  ...state,
  history: [...state.history, createSubmissionHistoryItem(event, state, details)].slice(-20),
});

export const withStateFlags = (state) => {
  const busy = [SUBMISSION_STATUS.PREPARING, SUBMISSION_STATUS.VALIDATING, SUBMISSION_STATUS.UPLOADING, SUBMISSION_STATUS.SUBMITTING, SUBMISSION_STATUS.PROCESSING, SUBMISSION_STATUS.RETRYING].includes(state.status);
  return {
    ...state,
    isBusy: busy,
    canCancel: busy,
    canRetry: state.status === SUBMISSION_STATUS.FAILED && (state.error?.retryable || state.retryCount < state.maxRetries),
    canReset: [SUBMISSION_STATUS.SUCCESS, SUBMISSION_STATUS.FAILED, SUBMISSION_STATUS.CANCELLED, SUBMISSION_STATUS.OFFLINE, SUBMISSION_STATUS.DUPLICATE].includes(state.status),
  };
};

export const setSubmissionPhase = (state, status, details = {}) => {
  const next = withStateFlags({
    ...state,
    status,
    phase: SUBMISSION_PHASES.includes(status) ? status : state.phase,
    progress: createProgress(status, details.progress ?? getPhaseProgress(status), details.message || getStatusLabel(status)),
    lastUpdatedAt: timestamp(),
    announcement: text(details.announcement, getStatusLabel(status)),
    error: details.error ? normalizeSubmissionError(details.error) : status === SUBMISSION_STATUS.FAILED ? state.error : null,
  });
  return appendHistory(next, details.event || status, details);
};

export const beginSubmission = (state, options = {}) => {
  if (state.isBusy) return appendHistory({ ...state, status: SUBMISSION_STATUS.DUPLICATE, duplicateOf: state.id, announcement: "A report submission is already in progress.", lastUpdatedAt: timestamp() }, SUBMISSION_EVENTS.DUPLICATE);
  return setSubmissionPhase({ ...state, attempts: state.attempts + 1, startedAt: timestamp(), completedAt: 0, response: null, error: null, validationErrors: [], fieldErrors: {}, requestKey: text(options.requestKey, state.requestKey), upload: { total: 0, completed: 0, failed: 0, bytes: 0, totalBytes: 0 } }, SUBMISSION_STATUS.PREPARING, { event: SUBMISSION_EVENTS.START, message: "Preparing report for submission." });
};

export const beginValidation = (state) => setSubmissionPhase(state, SUBMISSION_STATUS.VALIDATING, { event: SUBMISSION_EVENTS.VALIDATE, message: "Checking report details." });

export const completeValidation = (state, result) => {
  const normalized = normalizeValidationResult(result);
  if (!normalized.valid) {
    return withStateFlags(appendHistory({ ...state, status: SUBMISSION_STATUS.FAILED, phase: SUBMISSION_STATUS.VALIDATING, progress: createProgress(SUBMISSION_STATUS.FAILED, 0, "Report needs attention."), validationErrors: normalized.errors, fieldErrors: normalized.fieldErrors, error: normalizeSubmissionError({ code: "validation", message: "Check the highlighted fields before submitting.", retryable: false, fieldErrors: normalized.fieldErrors }), announcement: "Report validation found errors.", lastUpdatedAt: timestamp() }, SUBMISSION_EVENTS.FAILURE, { message: "Validation failed." }));
  }
  return setSubmissionPhase(state, SUBMISSION_STATUS.SUBMITTING, { event: SUBMISSION_EVENTS.SUBMIT, message: "Sending report." });
};

export const beginUpload = (state, files = []) => {
  const list = Array.isArray(files) ? files.slice(0, SUBMISSION_LIMITS.MAX_ATTACHMENTS) : [];
  const totalBytes = list.reduce((sum, file) => sum + number(file?.size, 0), 0);
  return setSubmissionPhase({ ...state, upload: { total: list.length, completed: 0, failed: 0, bytes: 0, totalBytes } }, SUBMISSION_STATUS.UPLOADING, { event: SUBMISSION_EVENTS.UPLOAD_PROGRESS, progress: 35, message: list.length ? "Uploading report attachments." : "Preparing report payload." });
};

export const updateUploadProgress = (state, progress = {}) => {
  const completed = clamp(integer(progress.completed, state.upload.completed), 0, Math.max(state.upload.total, 0));
  const failed = clamp(integer(progress.failed, state.upload.failed), 0, Math.max(state.upload.total, 0));
  const bytes = clamp(number(progress.bytes, state.upload.bytes), 0, Math.max(state.upload.totalBytes, 0));
  const base = state.upload.totalBytes > 0 ? bytes / state.upload.totalBytes : state.upload.total > 0 ? completed / state.upload.total : 1;
  const value = 30 + clamp(base * 35, 0, 35);
  return { ...state, progress: createProgress(SUBMISSION_STATUS.UPLOADING, value, text(progress.message, "Uploading attachments.")), upload: { ...state.upload, completed, failed, bytes }, lastUpdatedAt: timestamp(), announcement: text(progress.announcement, `Uploaded ${completed} of ${state.upload.total} attachments.`) };
};

export const beginProcessing = (state) => setSubmissionPhase(state, SUBMISSION_STATUS.PROCESSING, { event: SUBMISSION_EVENTS.PROCESS, message: "Server is processing the report." });

export const completeSubmission = (state, response) => {
  const normalized = normalizeResponse(response);
  const next = withStateFlags({ ...state, status: SUBMISSION_STATUS.SUCCESS, phase: SUBMISSION_STATUS.SUCCESS, progress: createProgress(SUBMISSION_STATUS.SUCCESS, 100, "Report submitted successfully."), response: normalized, error: null, completedAt: timestamp(), lastUpdatedAt: timestamp(), announcement: normalized.message });
  return appendHistory(next, SUBMISSION_EVENTS.SUCCESS, { message: normalized.message });
};

export const failSubmission = (state, error) => {
  const normalized = normalizeSubmissionError(error);
  const status = normalized.offline ? SUBMISSION_STATUS.OFFLINE : normalized.cancelled ? SUBMISSION_STATUS.CANCELLED : SUBMISSION_STATUS.FAILED;
  const next = withStateFlags({ ...state, status, phase: state.phase, progress: createProgress(status, 0, normalized.message), error: normalized, completedAt: status === SUBMISSION_STATUS.CANCELLED ? timestamp() : 0, lastUpdatedAt: timestamp(), announcement: normalized.message });
  return appendHistory(next, normalized.cancelled ? SUBMISSION_EVENTS.CANCEL : SUBMISSION_EVENTS.FAILURE, { message: normalized.message });
};

export const cancelSubmission = (state, reason = "Submission cancelled.") => failSubmission(state, { code: "cancelled", message: reason, cancelled: true, retryable: false });

export const markOffline = (state) => failSubmission(state, { code: "offline", message: "You appear to be offline. Reconnect and try again.", offline: true, retryable: true });

export const markOnline = (state) => {
  if (state.status !== SUBMISSION_STATUS.OFFLINE) return { ...state, isOnline: true };
  return withStateFlags({ ...state, status: SUBMISSION_STATUS.FAILED, isOnline: true, error: { ...state.error, offline: false }, announcement: "Connection restored. You can retry the submission.", lastUpdatedAt: timestamp() });
};

export const calculateRetryDelay = (retryCount, options = {}) => {
  const base = clamp(number(options.baseDelay, SUBMISSION_LIMITS.BASE_RETRY_DELAY), 100, SUBMISSION_LIMITS.MAX_RETRY_DELAY);
  const maximum = clamp(number(options.maxDelay, SUBMISSION_LIMITS.MAX_RETRY_DELAY), base, 60000);
  const exponential = Math.min(maximum, base * (2 ** Math.max(0, integer(retryCount, 0))));
  const jitter = bool(options.jitter, true) ? Math.floor(Math.random() * Math.max(50, exponential * 0.2)) : 0;
  return Math.min(maximum, exponential + jitter);
};

export const beginRetry = (state) => {
  if (state.retryCount >= state.maxRetries) return failSubmission(state, { code: "retry-limit", message: "Retry limit reached. Please review the report and try again later.", retryable: false });
  const retryCount = state.retryCount + 1;
  const delay = calculateRetryDelay(retryCount);
  return setSubmissionPhase({ ...state, retryCount, error: null }, SUBMISSION_STATUS.RETRYING, { event: SUBMISSION_EVENTS.RETRY, message: `Retrying submission in ${Math.ceil(delay / 1000)} seconds.`, progress: 10 });
};

export const resetSubmission = (state, options = {}) => createInitialSubmissionState({ ...options, submissionId: options.submissionId || state.id, isOnline: state.isOnline });

export const submissionReducer = (state, action = {}) => {
  const current = state || createInitialSubmissionState();
  switch (action.type) {
    case SUBMISSION_EVENTS.START: return beginSubmission(current, action);
    case SUBMISSION_EVENTS.PREPARE: return setSubmissionPhase(current, SUBMISSION_STATUS.PREPARING, action);
    case SUBMISSION_EVENTS.VALIDATE: return beginValidation(current);
    case SUBMISSION_EVENTS.VALIDATE + "_COMPLETE": return completeValidation(current, action.result);
    case SUBMISSION_EVENTS.UPLOAD_PROGRESS: return updateUploadProgress(current, action.progress);
    case SUBMISSION_EVENTS.SUBMIT: return setSubmissionPhase(current, SUBMISSION_STATUS.SUBMITTING, action);
    case SUBMISSION_EVENTS.PROCESS: return beginProcessing(current);
    case SUBMISSION_EVENTS.SUCCESS: return completeSubmission(current, action.response);
    case SUBMISSION_EVENTS.FAILURE: return failSubmission(current, action.error);
    case SUBMISSION_EVENTS.RETRY: return beginRetry(current);
    case SUBMISSION_EVENTS.CANCEL: return cancelSubmission(current, action.reason);
    case SUBMISSION_EVENTS.OFFLINE: return markOffline(current);
    case SUBMISSION_EVENTS.ONLINE: return markOnline(current);
    case SUBMISSION_EVENTS.RESET: return resetSubmission(current, action);
    default: return current;
  }
};

export const createSubmissionAnnouncement = (state, previousStatus = "") => {
  if (state.status === SUBMISSION_STATUS.SUCCESS) return state.response?.message || "Report submitted successfully.";
  if (state.status === SUBMISSION_STATUS.FAILED) return state.error?.message || "Submission failed. Review the report and try again.";
  if (state.status === SUBMISSION_STATUS.OFFLINE) return "You are offline. Submission will remain available to retry.";
  if (state.status === SUBMISSION_STATUS.CANCELLED) return "Submission cancelled.";
  if (state.status === SUBMISSION_STATUS.DUPLICATE) return "A submission is already in progress.";
  if (state.status !== previousStatus) return getStatusLabel(state.status);
  return state.progress.message || getStatusLabel(state.status);
};

export const createSubmissionNotice = (state) => ({
  visible: state.status !== SUBMISSION_STATUS.IDLE,
  status: state.status,
  label: getStatusLabel(state.status),
  tone: getStatusTone(state.status),
  progress: state.progress.value,
  message: state.progress.message || state.announcement,
  announcement: state.announcement,
  busy: state.isBusy,
  canCancel: state.canCancel,
  canRetry: state.canRetry,
  canReset: state.canReset,
});

export const createSubmissionButtonProps = (state, handlers = {}) => ({
  type: "button",
  disabled: state.isBusy || state.status === SUBMISSION_STATUS.SUCCESS,
  "aria-busy": state.isBusy,
  "aria-disabled": state.isBusy || state.status === SUBMISSION_STATUS.SUCCESS,
  "data-submission-status": state.status,
  onClick: state.isBusy ? handlers.onCancel : handlers.onSubmit,
  children: state.isBusy ? "Cancel submission" : state.status === SUBMISSION_STATUS.SUCCESS ? "Submitted" : "Submit report",
});

export const createRetryButtonProps = (state, onRetry) => ({
  type: "button",
  disabled: !state.canRetry,
  hidden: !state.canRetry,
  "aria-label": "Retry report submission",
  onClick: onRetry,
  children: "Try again",
});

export const createCancelButtonProps = (state, onCancel) => ({
  type: "button",
  disabled: !state.canCancel,
  hidden: !state.canCancel,
  "aria-label": "Cancel report submission",
  onClick: onCancel,
  children: "Cancel",
});

const createAbortController = () => typeof AbortController === "function" ? new AbortController() : { signal: undefined, abort() {} };

export const createSubmissionController = (options = {}) => {
  let state = createInitialSubmissionState(options);
  let previousStatus = state.status;
  let destroyed = false;
  let abortController = null;
  let retryTimer = null;
  const listeners = new Set();

  const emit = (action, next) => {
    listeners.forEach((listener) => {
      try { listener({ action, state: clone(next), notice: createSubmissionNotice(next), announcement: createSubmissionAnnouncement(next, previousStatus) }); } catch { /* listener isolation */ }
    });
  };
  const dispatch = (action) => {
    if (destroyed) return state;
    previousStatus = state.status;
    state = withStateFlags(submissionReducer(state, action));
    emit(action, state);
    return state;
  };
  const subscribe = (listener) => {
    if (typeof listener !== "function") return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const cancel = (reason) => {
    if (abortController) abortController.abort();
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
    return dispatch({ type: SUBMISSION_EVENTS.CANCEL, reason });
  };
  const execute = async (request, payload, requestOptions = {}) => {
    if (state.isBusy) return dispatch({ type: SUBMISSION_EVENTS.DUPLICATE });
    if (state.isOnline === false) return dispatch({ type: SUBMISSION_EVENTS.OFFLINE });
    dispatch({ type: SUBMISSION_EVENTS.START, requestKey: requestOptions.requestKey });
    dispatch({ type: SUBMISSION_EVENTS.VALIDATE });
    let validation;
    try { validation = await (requestOptions.validate ? requestOptions.validate(payload) : true); } catch (error) { return dispatch({ type: SUBMISSION_EVENTS.FAILURE, error }); }
    const validated = dispatch({ type: SUBMISSION_EVENTS.VALIDATE + "_COMPLETE", result: validation });
    if (validated.status === SUBMISSION_STATUS.FAILED) return validated;
    abortController = createAbortController();
    try {
      const response = await request(payload, { signal: abortController.signal, submissionId: state.id, attempt: state.attempts, onProgress: (progress) => dispatch({ type: SUBMISSION_EVENTS.UPLOAD_PROGRESS, progress }) });
      dispatch({ type: SUBMISSION_EVENTS.PROCESS });
      return dispatch({ type: SUBMISSION_EVENTS.SUCCESS, response });
    } catch (error) {
      return dispatch({ type: SUBMISSION_EVENTS.FAILURE, error });
    } finally {
      abortController = null;
    }
  };
  const retry = async (request, payload, requestOptions = {}) => {
    const next = dispatch({ type: SUBMISSION_EVENTS.RETRY });
    if (next.status !== SUBMISSION_STATUS.RETRYING) return next;
    const delay = calculateRetryDelay(next.retryCount, requestOptions);
    await new Promise((resolve) => { retryTimer = setTimeout(resolve, delay); });
    retryTimer = null;
    if (destroyed) return state;
    state = { ...state, status: SUBMISSION_STATUS.FAILED, isBusy: false };
    return execute(request, payload, requestOptions);
  };
  const setOnline = (online) => dispatch({ type: online ? SUBMISSION_EVENTS.ONLINE : SUBMISSION_EVENTS.OFFLINE });
  const getState = () => clone(state);
  const reset = () => dispatch({ type: SUBMISSION_EVENTS.RESET });
  const destroy = () => { cancel("Submission controller closed."); destroyed = true; listeners.clear(); };
  return { getState, dispatch, execute, retry, cancel, setOnline, reset, subscribe, destroy };
};

export const createFetchSubmissionRequest = (options = {}) => async (payload, context = {}) => {
  const fetcher = options.fetcher || (typeof fetch === "function" ? fetch : null);
  if (!fetcher) throw normalizeSubmissionError({ code: "fetch-unavailable", message: "Submission is unavailable in this environment.", retryable: false });
  const controller = createAbortController();
  const signal = context.signal || controller.signal;
  const timeout = setTimeout(() => controller.abort(), clamp(number(options.timeout, SUBMISSION_LIMITS.REQUEST_TIMEOUT), 1000, 120000));
  try {
    const response = await fetcher(options.url || "/api/bugs", { method: options.method || "POST", headers: { "Content-Type": "application/json", ...(options.headers || {}) }, body: JSON.stringify(payload), signal });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw { ...data, status: response.status, retryable: isRetryableStatus(response.status, data.code) };
    return { ...data, status: response.status, ok: true };
  } catch (error) {
    if (error?.name === "AbortError") throw { code: "timeout", message: "The submission request timed out.", retryable: true };
    throw error;
  } finally { clearTimeout(timeout); }
};

export const validateSubmissionPayload = (payload, options = {}) => {
  const value = isPlainObject(payload) ? payload : {};
  const errors = [];
  const fieldErrors = {};
  if (options.requireUrl !== false && !text(value.url).trim()) { errors.push({ code: "missing-url", message: "URL is required." }); fieldErrors.url = "Enter the URL under test."; }
  if (options.requireTitle && !text(value.title).trim()) { errors.push({ code: "missing-title", message: "Title is required." }); fieldErrors.title = "Add a short report title."; }
  if (options.requireDescription && !text(value.description).trim()) { errors.push({ code: "missing-description", message: "Description is required." }); fieldErrors.description = "Describe what went wrong."; }
  const attachments = Array.isArray(value.attachments) ? value.attachments : [];
  const totalSize = attachments.reduce((sum, file) => sum + number(file?.size, 0), 0);
  if (attachments.length > SUBMISSION_LIMITS.MAX_ATTACHMENTS) errors.push({ code: "too-many-attachments", message: "Too many attachments." });
  if (totalSize > SUBMISSION_LIMITS.MAX_TOTAL_SIZE) errors.push({ code: "attachments-too-large", message: "Attachments exceed the total size limit." });
  return { valid: errors.length === 0, errors, fieldErrors };
};

export const createSubmissionPayload = (fields = {}, options = {}) => {
  const source = isPlainObject(fields) ? fields : {};
  const payload = { ...source, clientSubmissionId: createSubmissionId(options.submissionId), submittedAt: new Date().toISOString() };
  if (options.omitAttachments) delete payload.attachments;
  return payload;
};

export const isSubmissionSuccessful = (state) => state?.status === SUBMISSION_STATUS.SUCCESS && Boolean(state.response?.ok !== false);
export const isSubmissionPending = (state) => Boolean(state && state.isBusy);
export const canRetrySubmission = (state) => Boolean(state?.canRetry);
export const canCancelSubmission = (state) => Boolean(state?.canCancel);
export const getSubmissionDuration = (state) => state?.startedAt ? Math.max(0, (state.completedAt || timestamp()) - state.startedAt) : 0;
export const getSubmissionSummary = (state) => ({ id: state.id, status: state.status, label: getStatusLabel(state.status), tone: getStatusTone(state.status), progress: state.progress.value, duration: getSubmissionDuration(state), attempts: state.attempts, retries: state.retryCount, responseId: state.response?.id || "", errorCode: state.error?.code || "" });

export const createSubmissionDebugSnapshot = (state) => ({ state: clone(state), summary: getSubmissionSummary(state), notice: createSubmissionNotice(state), validation: { errors: state.validationErrors, fieldErrors: state.fieldErrors }, history: state.history.slice(-10) });

export const serializeSubmissionState = (state) => JSON.stringify(createSubmissionDebugSnapshot(state));

export const restoreSubmissionState = (serialized, options = {}) => {
  try {
    const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized;
    if (!isPlainObject(parsed?.state)) return createInitialSubmissionState(options);
    return withStateFlags({ ...createInitialSubmissionState(options), ...parsed.state, status: SUBMISSION_STATUS.IDLE, isBusy: false, canCancel: false, announcement: "Previous submission state restored for review." });
  } catch { return createInitialSubmissionState(options); }
};

const reportSubmissionState = {
  SUBMISSION_STATUS,
  SUBMISSION_EVENTS,
  SUBMISSION_PHASES,
  SUBMISSION_LIMITS,
  createInitialSubmissionState,
  normalizeSubmissionError,
  normalizeResponse,
  normalizeValidationResult,
  beginSubmission,
  beginValidation,
  completeValidation,
  beginUpload,
  updateUploadProgress,
  beginProcessing,
  completeSubmission,
  failSubmission,
  cancelSubmission,
  markOffline,
  markOnline,
  calculateRetryDelay,
  beginRetry,
  resetSubmission,
  submissionReducer,
  createSubmissionController,
  createFetchSubmissionRequest,
  validateSubmissionPayload,
  createSubmissionPayload,
  createSubmissionNotice,
  createSubmissionButtonProps,
  createRetryButtonProps,
  createCancelButtonProps,
  getSubmissionSummary,
  serializeSubmissionState,
  restoreSubmissionState,
};

export default reportSubmissionState;
