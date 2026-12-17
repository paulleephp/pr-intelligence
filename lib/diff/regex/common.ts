import { verboseRegex } from './verbose'

// Pieces shared by regexes in more than one topic file (CODER.md §13).

// A single quote, double quote or backtick.
export const QUOTE = verboseRegex`["'\`]`
