// R03's name rules skip a name whose last word is one of these: it holds UI text, not a secret
// (S8-C9). The name is matched after camelCase is split and `.` is read as `_`, so passwordLabel,
// PASSWORD_REQUIRED and api_key.hint all end in one. The token formats (SECRET_VALUE_RULES) still
// run on these names, and "Ask Claude" doesn't skip them (hasAnySecret).
export const UI_NAME_ENDINGS: readonly string[] = [
  // UI text
  'label',
  'message',
  'msg',
  'placeholder',
  'hint',
  'error',
  'title',
  'text',
  'description',
  'tooltip',
  'heading',
  // Validation messages
  'too_short',
  'too_long',
  'required',
  'invalid',
  'mismatch',
]
