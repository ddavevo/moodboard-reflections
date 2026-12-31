/**
 * Notification — weekly board results and temporary sorting messages.
 * Receives a display variant and message. Callers own timing and content.
 * Announces errors immediately and other results politely. No state, refs or saves.
 */
import type { ReactNode } from 'react'
import { cva } from 'class-variance-authority'

const notificationStyles = cva('rounded-lg px-4 py-3 text-sm', {
  variants: {
    variant: {
      success: 'mb-5 bg-selection text-primary',
      error: 'mb-5 bg-destructive/10 text-destructive',
      toast: 'pointer-events-none fixed top-[calc(1rem+env(safe-area-inset-top))] left-1/2 w-max max-w-[90vw] wrap-anywhere -translate-x-1/2 bg-primary text-primary-foreground',
    },
  },
})

export function Notification({ variant, children }: {
  variant: 'success' | 'error' | 'toast'
  children: ReactNode
}) {
  return (
    <div data-slot="notification" data-variant={variant} role={variant === 'error' ? 'alert' : 'status'}
      className={notificationStyles({ variant })} hidden={!children}>
      {children}
    </div>
  )
}
