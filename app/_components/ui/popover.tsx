/**
 * Popover — anchored panels for week browsing, pin filters and group choices.
 * Accepts Radix positioning, focus and dismissal props. Inline panels stay in
 * the sorting workspace for its gesture handlers. No local state, refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-popover'
import { cn } from '@/app/_lib/utils'

export const PopoverAnchor = Primitive.Anchor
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

export function PopoverHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      className={cn("flex flex-col gap-0.5 text-sm", className)}
      {...props}
    />
  )
}

export function PopoverTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      data-slot="popover-title"
      className={cn("font-medium", className)}
      {...props}
    />
  )
}

export function PopoverDescription({
  className,
  ...props
}: ComponentProps<"p">) {
  return (
    <p
      data-slot="popover-description"
      className={cn("text-foreground/70", className)}
      {...props}
    />
  )
}
