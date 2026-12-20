import { Severity } from './severity'

// R008 bands (user, 2026-12-12): under 100 lines, no finding; 100–199 low; 200–400 medium;
// over 400 high. Each entry is the lowest line count of its band, highest band first.
export const REVIEW_SIZE_BANDS = [
  { from: 401, severity: Severity.High },
  { from: 200, severity: Severity.Medium },
  { from: 100, severity: Severity.Low },
] as const
