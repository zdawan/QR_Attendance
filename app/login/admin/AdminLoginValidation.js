export const ADMIN_EMAIL_MIN_LENGTH = 3;
export const ADMIN_EMAIL_MAX_LENGTH = 254;
export const ADMIN_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeADMINEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isADMINEmailEmpty(value) {
  return normalizeADMINEmail(value).length === 0;
}

export function isADMINEmailTooShort(value) {
  return normalizeADMINEmail(value).length < ADMIN_EMAIL_MIN_LENGTH;
}

export function isADMINEmailTooLong(value) {
  return normalizeADMINEmail(value).length > ADMIN_EMAIL_MAX_LENGTH;
}

export function matchesADMINEmailPattern(value) {
  return ADMIN_EMAIL_PATTERN.test(normalizeADMINEmail(value));
}

export function validateADMINEmail(value) {
  const normalizedEmail = normalizeADMINEmail(value);

  if (isADMINEmailEmpty(normalizedEmail)) {
    return "Please enter your email address.";
  }

  if (isADMINEmailTooShort(normalizedEmail)) {
    return "Email address is too short.";
  }

  if (isADMINEmailTooLong(normalizedEmail)) {
    return "Email address is too long.";
  }

  if (!matchesADMINEmailPattern(normalizedEmail)) {
    return "Please enter a valid email address.";
  }

  return "";
}

export function getADMINEmailValidationState(value) {
  const normalizedEmail = normalizeADMINEmail(value);
  const error = validateADMINEmail(normalizedEmail);

  return {
    value: normalizedEmail,
    error,
    valid: !error,
    empty: isADMINEmailEmpty(normalizedEmail),
    tooShort: isADMINEmailTooShort(normalizedEmail),
    tooLong: isADMINEmailTooLong(normalizedEmail),
    patternMatch: matchesADMINEmailPattern(normalizedEmail),
  };
}

export function getADMINEmailInputProps(value, disabled = false) {
  const state = getADMINEmailValidationState(value);

  return {
    type: "email",
    inputMode: "email",
    autoComplete: "email",
    minLength: ADMIN_EMAIL_MIN_LENGTH,
    maxLength: ADMIN_EMAIL_MAX_LENGTH,
    required: true,
    disabled,
    value: state.value,
    "aria-invalid": Boolean(state.error),
  };
}

export function shouldShowADMINEmailError(value, touched = false) {
  return Boolean(touched && validateADMINEmail(value));
}
