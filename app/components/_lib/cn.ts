import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Joins class names (clsx: strings, `flag && "class"`, arrays, objects) and resolves
 * conflicting Tailwind classes, the later one winning (tailwind-merge), so long class lists
 * can be written in readable groups.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
