/**
 * AlertDialog — confirm replacement or deletion in DataBackup.
 * Receives controlled open state, a title, description and action callbacks.
 * Radix focuses Cancel and blocks outside clicks. No local refs or saves.
 */
'use client'

import type { VariantProps } from 'class-variance-authority'
import { buttonVariants } from './button'
import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-alert-dialog'
import { cn } from '@/app/_lib/utils'

export const AlertDialogPortal = Primitive.Portal

export function AlertDialogOverlay({ className, ...props }: ComponentProps<typeof Primitive.Overlay>) {
  return <Primitive.Overlay data-slot="alert-dialog-overlay"
    className={cn('fixed inset-0 grid place-items-center overflow-y-auto bg-overlay py-4', className)}
    {...props} />
}

export const AlertDialog = Primitive.Root
export const AlertDialogTitle = Primitive.Title
export const AlertDialogDescription = Primitive.Description
export const AlertDialogTrigger = Primitive.Trigger

type ActionStyle = VariantProps<typeof buttonVariants>

export function AlertDialogCancel({ variant, size, className, asChild, ...props }: ComponentProps<typeof Primitive.Cancel> & ActionStyle) {
  return <Primitive.Cancel data-slot="alert-dialog-cancel" asChild={asChild}
    className={cn((!asChild || variant || size) && buttonVariants({ variant: variant ?? 'outline', size }), className)} {...props} />
}

export function AlertDialogAction({ variant, size, className, asChild, ...props }: ComponentProps<typeof Primitive.Action> & ActionStyle) {
  return <Primitive.Action data-slot="alert-dialog-action" asChild={asChild}
    className={cn((!asChild || variant || size) && buttonVariants({ variant, size }), className)} {...props} />
}

export function AlertDialogContent({ size = 'default', className, ...props }: ComponentProps<typeof Primitive.Content> & { size?: 'default' | 'sm' }) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay>
        <Primitive.Content data-slot="alert-dialog-content" data-size={size}
          className={cn('group/alert-dialog-content grid w-[92vw] max-w-md data-[size=sm]:max-w-xs gap-4 rounded-xl bg-background p-6 shadow-(--shadow-dialog)', className)}
          {...props} />
      </AlertDialogOverlay>
    </AlertDialogPortal>
  )
}

export function AlertDialogHeader({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        "grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-4 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]",
        className
      )}
      {...props}
    />
  )
}

export function AlertDialogFooter({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-foreground/5 p-4 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

export function AlertDialogMedia({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        "mb-2 inline-flex size-10 items-center justify-center rounded-md bg-foreground/10 sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-6",
        className
      )}
      {...props}
    />
  )
}
