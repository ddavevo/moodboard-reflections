/**
 * cn combines conditional class names for shared UI components such as Button.
 * Returns Tailwind classes with later conflicting utilities taking precedence.
 * No state, refs, callbacks or storage.
 */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
