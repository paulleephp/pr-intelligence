// credit: napuzba
// https://napuzba.com/improve-regular-expressions/
// to match a literal space or #, you must write \x20 or \#
export const verboseRegex = (strings: TemplateStringsArray, ...values: string[]) => {
  const raw = String.raw(strings, ...values);
  const cleaned = raw
    .replace(/(^|\s+)#.*$/gm, '')  // Strip comments
    .replace(/\s+/g, '');          // Strip whitespace
  return new RegExp(cleaned, 'i');
};
