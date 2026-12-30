/**
 * Regular-expression-based form and field validation utilities.
 */

export const VALIDATION_PATTERNS = {
  // At least 3 non-whitespace characters, no ASCII control characters
  title: /^[^\x00-\x1F]{3,160}$/,
  // Client or organization name: 2 to 120 printable characters
  clientName: /^[^\x00-\x1F]{2,120}$/,
  // Optional email format check (RFC-style practical regex)
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  // Detects at least 4 words in the raw client request
  minWords: /\b\w+\b/g,
};

export interface IntakeFormValues {
  title: string;
  clientName: string;
  rawRequest: string;
}

export interface IntakeFieldErrors {
  title?: string;
  clientName?: string;
  rawRequest?: string;
}

/**
 * Validates all fields of the Client Request Intake form using regular expressions.
 */
export function validateIntakeForm(values: IntakeFormValues): IntakeFieldErrors {
  const errors: IntakeFieldErrors = {};
  const cleanTitle = values.title.trim();
  const cleanClient = values.clientName.trim();
  const cleanRequest = values.rawRequest.trim();

  if (!cleanTitle) {
    errors.title = 'Please enter a short project title.';
  } else if (!VALIDATION_PATTERNS.title.test(cleanTitle)) {
    errors.title = 'Project title must be between 3 and 160 valid characters.';
  }

  if (!cleanClient) {
    errors.clientName = 'Please enter the client or organization name.';
  } else if (!VALIDATION_PATTERNS.clientName.test(cleanClient)) {
    errors.clientName = 'Client name must be between 2 and 120 valid characters.';
  }

  if (!cleanRequest) {
    errors.rawRequest = 'Please paste the original client message.';
  } else if (cleanRequest.length < 20) {
    errors.rawRequest =
      'Please paste at least 20 characters of the original client message.';
  } else {
    const words = cleanRequest.match(VALIDATION_PATTERNS.minWords) || [];
    if (words.length < 4) {
      errors.rawRequest =
        'Please include at least 4 words so requirements can be analyzed.';
    }
  }

  return errors;
}

/**
 * Validates a checklist item label before adding it.
 */
export function validateChecklistLabel(label: string): string | null {
  const clean = label.trim();
  if (!clean) return 'Checklist item cannot be empty.';
  if (clean.length < 3) return 'Checklist item must be at least 3 characters.';
  if (clean.length > 200) return 'Checklist item cannot exceed 200 characters.';
  return null;
}
