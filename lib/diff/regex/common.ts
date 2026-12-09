import { verboseRegex } from './verbose'

// Pieces shared by regexes in more than one topic file (CODER.md §13).

// A single or double quote.
export const QUOTE = verboseRegex`['"]`
