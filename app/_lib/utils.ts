/**
 * cn combines conditional class names for shared UI components such as Button.
 * Returns Tailwind classes with later conflicting utilities taking precedence.
 * No state, refs, callbacks or storage.
 */
import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Register custom utility names so a caller can override a shared component's
// defaults. Without these names, text-note can be mistaken for a text color.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ['tight', 'compact', 'control', 'row', 'section', 'control-x', 'binder', 'writing', 'summary'],
      text: [
        'micro', 'small', 'note', 'body', 'detail', 'header', 'section', 'pin-label',
        'subheading', 'panel', 'page-title', 'workspace-title', 'group-title', 'pin-title',
        'reflection-title', 'writing-title', 'summary', 'concept-title', 'preview-title',
      ],
      font: ['body', 'heading'],
      tracking: ['title', 'heading', 'header'],
      leading: ['body', 'reading', 'preview'],
      radius: ['pin', 'tag', 'field', 'card', 'popup', 'dialog'],
      shadow: ['menu', 'dialog', 'chip', 'control', 'pin', 'pin-action', 'preview', 'toolbar',
        'filter', 'group-menu', 'drag', 'phrase-popup', 'phrase', 'workspace-active', 'caret'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
