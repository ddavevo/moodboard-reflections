/**
 * Button — shared control for the weekly board and reflection screens.
 * Receives a visual variant, size and native button props, including refs and events.
 * Icons marked data-icon="only" are centered. The caller supplies aria-label.
 * Forwards them to the button so forms retain native submit behavior.
 * No local state, internal refs or saves. Callers own their actions.
 */
import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/app/_lib/utils'

export const buttonVariants = cva(
  'cursor-pointer rounded-md border text-sm leading-body enabled:hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-55 ' +
  '[&>[data-icon=only]]:mx-auto [&>[data-icon=only]]:size-4 [&>[data-icon=only]]:pointer-events-none',
  {
    variants: {
      size: {
        default: 'px-control-x py-control',
        lg: 'min-w-[90px] px-5 py-3',
      },
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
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
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
