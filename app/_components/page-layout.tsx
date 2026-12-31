/**
 * PageLayout — Shared structure for the board, reflection, simulation, design system and error page.
 *
 * Receives main attributes, header content, children and optional styles and slot names.
 * Renders the header and content as siblings. No state, refs, callbacks or saves.
 */
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '@/app/_lib/utils'

type PageLayoutProps = ComponentPropsWithoutRef<'main'> & {
  header: ReactNode
  headerClassName?: string
  headerSlot?: string
  contentClassName?: string
  contentSlot?: string
}

export function PageLayout({
  header, headerClassName, headerSlot = 'page-header',
  children, contentClassName, contentSlot = 'page-content',
  className, ...props
}: PageLayoutProps) {
  return (
    <main {...props} className={cn('flex flex-col', className)}>
      <header data-slot={headerSlot} className={headerClassName}>{header}</header>
      <div data-slot={contentSlot} className={cn('flex flex-1 flex-col mt-4 gap-4', contentClassName)}>
        {children}
      </div>
    </main>
  )
}
