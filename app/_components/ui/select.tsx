/**
 * Select — saved week navigation.
 * Receives a labeled trigger, grouped choices and a value change handler.
 * Radix handles focus and selection. SavedWeeks navigates. No local refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUpIcon, ChevronDownIcon } from 'lucide-react'
import { cn } from '@/app/_lib/utils'

export const Select = Primitive.Root
export const SelectValue = Primitive.Value
export const SelectGroup = Primitive.Group

export function SelectTrigger({ children, size = 'default', className, ...props }: ComponentProps<typeof Primitive.Trigger> & { size?: 'sm' | 'default' }) {
  return (
    <Primitive.Trigger data-slot="select-trigger" data-size={size}
      className={cn('flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-border px-3 py-2.5 data-[size=sm]:py-1 text-sm', className)}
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
        <SelectScrollUpButton />
        <Primitive.Viewport className="p-1">{children}</Primitive.Viewport>
        <SelectScrollDownButton />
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

export function SelectLabel({
  className,
  ...props
}: ComponentProps<typeof Primitive.Label>) {
  return (
    <Primitive.Label
      data-slot="select-label"
      className={cn("px-1.5 py-1 text-xs text-foreground/70", className)}
      {...props}
    />
  )
}

export function SelectSeparator({
  className,
  ...props
}: ComponentProps<typeof Primitive.Separator>) {
  return (
    <Primitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

export function SelectScrollUpButton({
  className,
  ...props
}: ComponentProps<typeof Primitive.ScrollUpButton>) {
  return (
    <Primitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "z-10 flex cursor-default items-center justify-center bg-surface py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" aria-hidden="true" />
    </Primitive.ScrollUpButton>
  )
}

export function SelectScrollDownButton({
  className,
  ...props
}: ComponentProps<typeof Primitive.ScrollDownButton>) {
  return (
    <Primitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "z-10 flex cursor-default items-center justify-center bg-surface py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" aria-hidden="true" />
    </Primitive.ScrollDownButton>
  )
}
