/**
 * DropdownMenu — keyboard and pointer actions for GroupFilmstrip and DataBackup.
 * Receives Radix props, including item selection and focus callbacks.
 * Radix manages focus, positioning and dismissal. No local refs or saves.
 */
'use client'

import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-dropdown-menu'
import { cn } from '@/app/_lib/utils'

export const DropdownMenu = Primitive.Root
export const DropdownMenuTrigger = Primitive.Trigger
export const DropdownMenuGroup = Primitive.Group

export function DropdownMenuContent({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content data-slot="dropdown-menu-content" sideOffset={6} collisionPadding={6}
        className={cn('w-48 rounded-xl border border-border bg-background p-1 shadow-(--shadow-menu)', className)}
        {...props} />
    </Primitive.Portal>
  )
}

export function DropdownMenuItem({
  destructive, className, ...props
}: ComponentProps<typeof Primitive.Item> & { destructive?: boolean }) {
  return (
    <Primitive.Item data-slot="dropdown-menu-item"
      className={cn('cursor-pointer rounded-md p-2.5 text-sm outline-none data-highlighted:bg-foreground/10',
        destructive && 'text-destructive data-highlighted:bg-destructive/10', className)}
      {...props} />
  )
}
