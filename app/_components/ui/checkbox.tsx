/**
 * Checkbox — simulation week selection.
 * Receives Radix checkbox props and forwards checked changes to WeekPicker.
 * Radix supplies the form input. No local state, refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'
import { cn } from '@/app/_lib/utils'

export function Checkbox({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root data-slot="checkbox"
      className={cn('grid size-5 shrink-0 cursor-pointer place-items-center rounded border border-border bg-surface data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground', className)}
      {...props}>
      <Primitive.Indicator data-slot="checkbox-indicator">
        <Check aria-hidden="true" className="size-4" />
      </Primitive.Indicator>
    </Primitive.Root>
  )
}
