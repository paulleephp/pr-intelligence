import type { SecretFileKind } from "@/types/diff/secret";
import { CAMEL_CASE_BOUNDARY, CAMEL_CASE_SEGMENTS } from "../constants/secret/camel-case";

const splitWord = (word: string): string => word.replace(CAMEL_CASE_BOUNDARY, "$&_");

// Splits names only. A split value could pass the minimum length or look like a placeholder.
export const splitCamelCase = (line: string, fileKind: SecretFileKind): string =>
  line.replace(CAMEL_CASE_SEGMENTS[fileKind], (match, keyQuote?: string, valueQuote?: string) => {
    if (keyQuote) return splitWord(match);
    const isValue = Boolean(valueQuote) || match.length > 1;
    return isValue ? match : `${match}_`;
  });
