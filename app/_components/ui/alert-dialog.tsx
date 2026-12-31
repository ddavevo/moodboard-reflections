/**
 * AlertDialog — confirm replacement or deletion in DataBackup.
 * Receives controlled open state, a title, description and action callbacks.
 * Radix focuses Cancel and blocks outside clicks. No local refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-alert-dialog'
import { cn } from '@/app/_lib/utils'

export const AlertDialog = Primitive.Root
export const AlertDialogTitle = Primitive.Title
export const AlertDialogDescription = Primitive.Description
export const AlertDialogCancel = Primitive.Cancel
export const AlertDialogAction = Primitive.Action

export function AlertDialogContent({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay data-slot="alert-dialog-overlay" className="fixed inset-0 grid place-items-center overflow-y-auto bg-overlay py-4">
        <Primitive.Content data-slot="alert-dialog-content"
          className={cn('grid w-[92vw] max-w-md gap-4 rounded-xl bg-background p-6 shadow-(--shadow-dialog)', className)}
          {...props} />
      </Primitive.Overlay>
    </Primitive.Portal>
  )
}
