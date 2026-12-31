/**
 * Popover — anchored panels for week browsing, pin filters and group choices.
 * Accepts Radix positioning, focus and dismissal props. Inline panels stay in
 * the sorting workspace for its gesture handlers. No local state, refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-popover'
import { cn } from '@/app/_lib/utils'

export const Popover = Primitive.Root
export const PopoverTrigger = Primitive.Trigger

export function PopoverContent({
  inline, className, ...props
}: ComponentProps<typeof Primitive.Content> & { inline?: boolean }) {
  const content = (
    <Primitive.Content data-slot="popover-content" sideOffset={8} collisionPadding={8}
      className={cn('max-h-(--radix-popover-content-available-height) overflow-y-auto rounded-xl border border-border bg-surface p-4 shadow-(--shadow-menu)', className)}
      {...props} />
  )
  return inline ? content : <Primitive.Portal>{content}</Primitive.Portal>
}
