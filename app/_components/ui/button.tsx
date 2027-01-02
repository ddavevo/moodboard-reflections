/**
 * Button — shared control for the weekly board and reflection screens.
 * Receives a visual variant, size and native button or link props, including refs and events.
 * Icon sizes center a single SVG. data-icon="only" also works on text sizes. The caller supplies aria-label.
 * asChild forwards styling and events to one child. Header supplies href for native links. Buttons retain native form behavior.
 * No local state, internal refs or saves. Callers own their actions.
 */
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/app/_lib/utils'

const iconButton = 'inline-flex items-center justify-center p-0 [&>svg]:size-4 [&>svg]:pointer-events-none'

export const buttonVariants = cva(
  'cursor-pointer rounded-md border text-sm leading-body enabled:hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-55 ' +
  '[&>[data-icon=only]]:mx-auto [&>[data-icon=only]]:size-4 [&>[data-icon=only]]:pointer-events-none',
  {
    variants: {
      size: {
        xs: 'inline-flex items-center justify-center gap-1 h-6 px-2 text-xs',
        sm: 'inline-flex items-center justify-center gap-1.5 h-8 px-3',
        'icon-xs': [iconButton, 'size-6'],
        'icon-sm': [iconButton, 'size-8'],
        icon: [iconButton, 'size-9'],
        'icon-lg': [iconButton, 'size-10'],
        default: 'px-control-x py-control',
        lg: 'min-w-[90px] px-5 py-3',
      },
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        outline: 'border-border bg-background text-foreground hover:bg-selection',
        link: 'border-transparent bg-transparent text-primary underline-offset-4 hover:underline',
        secondary: 'border-border bg-transparent',
        choice: 'min-w-0 border-border bg-transparent text-left wrap-anywhere aria-pressed:border-choice-border aria-pressed:bg-selection aria-pressed:inset-ring aria-pressed:inset-ring-choice-border',
        destructive: 'border-border bg-transparent text-destructive',
        ghost: 'border-transparent bg-transparent',
      },
    },
    compoundVariants: [
      { variant: 'choice', size: 'default', className: 'p-3.5' },
    ],
    defaultVariants: { variant: 'default', size: 'default' },
  }
)

export function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: ((ComponentProps<'button'> & { href?: never }) | (ComponentProps<'a'> & { href: string })) & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const shared = {
    'data-slot': 'button',
    'data-variant': variant,
    'data-size': size,
    className: cn(buttonVariants({ variant, size }), className),
  }
  if (asChild) return <Slot.Root {...shared} {...props} />
  if (props.href !== undefined) return <a {...shared} {...props} />
  return <button {...shared} {...props} />
}
