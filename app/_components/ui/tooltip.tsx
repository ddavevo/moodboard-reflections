/**
 * Tooltip — hover and keyboard hints for sorting controls.
 * Receives label text and one focusable child. Radix manages timing, focus,
 * positioning and dismissal. No local state, refs, callbacks or saves.
 */
'use client'

import type { ReactElement } from 'react'
import * as Primitive from '@radix-ui/react-tooltip'

export const TooltipProvider = Primitive.Provider

export function Tooltip({ label, children }: { label: string, children: ReactElement }) {
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          data-slot="tooltip-content"
          sideOffset={6}
          className="max-w-xs rounded-md bg-foreground px-3 py-1.5 text-xs text-background"
        >
          {label}
          <Primitive.Arrow className="fill-foreground" />
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
