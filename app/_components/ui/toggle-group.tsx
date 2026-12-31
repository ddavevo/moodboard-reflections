/**
 * ToggleGroup — one active view in SortPins and ReflectionSummary.
 * Receives the selected value, labeled items and a change callback.
 * Radix handles keyboard focus. Callers own selection and persistence.
 * No local state or refs.
 */
'use client'

import type { ComponentProps, ReactNode } from 'react'
import * as Primitive from '@radix-ui/react-toggle-group'
import { cn } from '@/app/_lib/utils'

type ToggleGroupProps = {
  label: string
  value: string
  onValueChange: (value: string) => void
  children: ReactNode
  className?: string
}

export function ToggleGroup({ label, value, onValueChange, children, className }: ToggleGroupProps) {
  // Keep pressed-button semantics. A newly pressed item follows the current one.
  return (
    <Primitive.Root data-slot="toggle-group" type="multiple" aria-label={label}
      className={cn('flex', className)} value={[value]}
      onValueChange={values => {
        const next = values.find(item => item !== value)
        if (next) onValueChange(next)
      }}>
      {children}
    </Primitive.Root>
  )
}

export function ToggleGroupItem({ className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return <Primitive.Item data-slot="toggle-group-item"
    className={cn('cursor-pointer rounded-full border border-border px-4 py-2 max-[541px]:px-3 hover:opacity-70 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground', className)}
    {...props} />
}
