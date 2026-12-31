/**
 * RadioGroup — one choice among the sorting filters.
 * Radix handles keyboard navigation. SortPins passes the current value and
 * handles changes. No local state, refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-radio-group'
import { cn } from '@/app/_lib/utils'

export const RadioGroup = Primitive.Root

export function RadioGroupItem({ className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item data-slot="radio-group-item"
      className={cn('grid size-4 shrink-0 cursor-pointer place-items-center rounded-full border border-current p-0 text-primary', className)}
      {...props}>
      <Primitive.Indicator data-slot="radio-indicator" className="size-2 rounded-full bg-current" />
    </Primitive.Item>
  )
}
