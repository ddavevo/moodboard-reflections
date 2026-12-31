/**
 * Select — saved week navigation.
 * Receives a labeled trigger, grouped choices and a value change handler.
 * Radix handles focus and selection. SavedWeeks navigates. No local refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/app/_lib/utils'

export const Select = Primitive.Root
export const SelectValue = Primitive.Value
export const SelectGroup = Primitive.Group

export function SelectTrigger({ children, className, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger data-slot="select-trigger"
      className={cn('flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-border px-3 py-2.5 text-sm', className)}
      {...props}>
      {children}
      <Primitive.Icon asChild><ChevronDown aria-hidden="true" className="size-4" /></Primitive.Icon>
    </Primitive.Trigger>
  )
}

export function SelectContent({ children, className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content data-slot="select-content" position="popper" sideOffset={4} collisionPadding={8}
        className={cn('max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg border border-border bg-surface shadow-(--shadow-menu)', className)}
        {...props}>
        <Primitive.Viewport className="p-1">{children}</Primitive.Viewport>
      </Primitive.Content>
    </Primitive.Portal>
  )
}

export function SelectItem({ children, className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item data-slot="select-item"
      className={cn('flex cursor-pointer items-center justify-between gap-2 rounded-md p-2 text-sm outline-none data-highlighted:bg-selection', className)}
      {...props}>
      <Primitive.ItemText>{children}</Primitive.ItemText>
      <Primitive.ItemIndicator><Check aria-hidden="true" className="size-4" /></Primitive.ItemIndicator>
    </Primitive.Item>
  )
}
