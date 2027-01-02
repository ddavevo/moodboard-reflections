/**
 * DropdownMenu — keyboard and pointer actions for GroupFilmstrip and DataBackup.
 * Receives Radix props, including item selection and focus callbacks.
 * Radix manages focus, positioning and dismissal. No local refs or saves.
 */
'use client'

import { CheckIcon, ChevronRightIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import * as Primitive from '@radix-ui/react-dropdown-menu'
import { cn } from '@/app/_lib/utils'

export const DropdownMenuPortal = Primitive.Portal
export const DropdownMenuSub = Primitive.Sub
export const DropdownMenuRadioGroup = Primitive.RadioGroup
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
  destructive, inset, variant = destructive ? 'destructive' : 'default', className, ...props
}: ComponentProps<typeof Primitive.Item> & { destructive?: boolean, inset?: boolean, variant?: 'default' | 'destructive' }) {
  return (
    <Primitive.Item data-slot="dropdown-menu-item" data-inset={inset} data-variant={variant}
      className={cn('cursor-pointer rounded-md p-2.5 text-sm outline-none data-highlighted:bg-foreground/10',
        inset && 'pl-7', variant === 'destructive' && 'text-destructive data-highlighted:bg-destructive/10', className)}
      {...props} />
  )
}

export function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: ComponentProps<typeof Primitive.CheckboxItem> & {
  inset?: boolean
}) {
  return (
    <Primitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-selection focus:text-foreground focus:**:text-foreground data-[inset=true]:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <Primitive.ItemIndicator>
          <CheckIcon className="size-4" aria-hidden="true" />
        </Primitive.ItemIndicator>
      </span>
      {children}
    </Primitive.CheckboxItem>
  )
}

export function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: ComponentProps<typeof Primitive.RadioItem> & {
  inset?: boolean
}) {
  return (
    <Primitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-selection focus:text-foreground focus:**:text-foreground data-[inset=true]:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <Primitive.ItemIndicator>
          <CheckIcon className="size-4" aria-hidden="true" />
        </Primitive.ItemIndicator>
      </span>
      {children}
    </Primitive.RadioItem>
  )
}

export function DropdownMenuLabel({
  className,
  inset,
  ...props
}: ComponentProps<typeof Primitive.Label> & {
  inset?: boolean
}) {
  return (
    <Primitive.Label
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn(
        "px-1.5 py-1 text-xs font-medium text-foreground/70 data-[inset=true]:pl-7",
        className
      )}
      {...props}
    />
  )
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof Primitive.Separator>) {
  return (
    <Primitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

export function DropdownMenuShortcut({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "ml-auto text-xs tracking-widest text-foreground/70 group-focus/dropdown-menu-item:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: ComponentProps<typeof Primitive.SubTrigger> & {
  inset?: boolean
}) {
  return (
    <Primitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-selection focus:text-foreground not-data-[variant=destructive]:focus:**:text-foreground data-[inset=true]:pl-7 data-open:bg-selection data-open:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="size-4" aria-hidden="true" />
    </Primitive.SubTrigger>
  )
}

export function DropdownMenuSubContent({
  className,
  ...props
}: ComponentProps<typeof Primitive.SubContent>) {
  return (
    <Primitive.SubContent
      data-slot="dropdown-menu-sub-content"
      className={cn(
        "z-50 min-w-40 rounded-xl border border-border bg-background p-1 text-foreground shadow-(--shadow-menu)",
        className
      )}
      {...props}
    />
  )
}
