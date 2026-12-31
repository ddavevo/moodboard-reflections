/**
 * Notification — weekly board results and temporary sorting messages.
 * Receives a display variant and message. Callers own timing and content.
 * Announces errors immediately and other results politely. Optional dismissal stays local.
 * No refs or saves.
 */
'use client'

import { useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './button'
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

export function Notification({ variant, children, dismissible }: {
  dismissible?: boolean
  variant: 'success' | 'error' | 'toast'
  children: ReactNode
}) {
  const [isDismissed, setIsDismissed] = useState(false)
  if (dismissible && isDismissed) return null

  return (
    <div data-slot="notification" data-variant={variant} role={variant === 'error' ? 'alert' : 'status'}
      className={notificationStyles({ variant })} hidden={!children}>
      {dismissible ? (
        <div className="flex items-center justify-between gap-3">
          {children}
          <Button type="button" variant="secondary" aria-label="Dismiss notification"
            className="-my-1.5 -mr-2 size-8 shrink-0 p-0" onClick={() => setIsDismissed(true)}>
            <X data-icon="only" aria-hidden="true" />
          </Button>
        </div>
      ) : children}
    </div>
  )
}
