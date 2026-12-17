// Every check reads only the start of a line, so a very long line can't make the regexes slow. A secret
// that starts after this many characters isn't found.
export const SECRET_SCAN_LINE_LIMIT = 300
