/**
 * Dialog — modal controls used by DataBackup.
 * Accepts Radix props, children and callbacks. Radix owns focus and open state.
 * Content renders in a portal. No local refs or saves.
 */
'use client'

import { X } from 'lucide-react'
import { Button } from './button'
import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-dialog'
import { cn } from '@/app/_lib/utils'

export const DialogPortal = Primitive.Portal

export function DialogOverlay({ className, ...props }: ComponentProps<typeof Primitive.Overlay>) {
  return <Primitive.Overlay data-slot="dialog-overlay"
    className={cn('fixed inset-0 grid place-items-center overflow-y-auto bg-overlay py-4', className)}
    {...props} />
}

export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogClose = Primitive.Close
export const DialogTitle = Primitive.Title
export const DialogDescription = Primitive.Description

export function DialogContent({ children, showCloseButton = true, className, ...props }: ComponentProps<typeof Primitive.Content> & { showCloseButton?: boolean }) {
  return (
    <DialogPortal>
      <DialogOverlay>
        <Primitive.Content
          data-slot="dialog-content"
          className={cn('relative w-[92vw] max-w-md rounded-xl bg-background p-6 text-foreground shadow-(--shadow-dialog)', className)}
          {...props}
        >
          {children}
          {showCloseButton && (
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="icon-sm" className="absolute right-3 top-3" aria-label="Close">
                <X aria-hidden="true" />
              </Button>
            </DialogClose>
          )}
        </Primitive.Content>
      </DialogOverlay>
    </DialogPortal>
  )
}

export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

export function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-foreground/5 p-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <Primitive.Close asChild>
          <Button variant="outline">Close</Button>
        </Primitive.Close>
      )}
    </div>
  )
}
