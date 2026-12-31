/**
 * Dialog — modal controls used by DataBackup.
 * Accepts Radix props, children and callbacks. Radix owns focus and open state.
 * Content renders in a portal. No local refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-dialog'
import { cn } from '@/app/_lib/utils'

export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogClose = Primitive.Close
export const DialogTitle = Primitive.Title
export const DialogDescription = Primitive.Description

export function DialogContent({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay data-slot="dialog-overlay" className="fixed inset-0 grid place-items-center overflow-y-auto bg-overlay py-4">
        <Primitive.Content
          data-slot="dialog-content"
          className={cn('w-[92vw] max-w-md rounded-xl bg-background p-6 text-foreground shadow-(--shadow-dialog)', className)}
          {...props}
        />
      </Primitive.Overlay>
    </Primitive.Portal>
  )
}
