/**
 * ToggleGroup — standard selection or one active view in SortPins and ReflectionSummary.
 * Receives the selected value, labeled items and a change callback.
 * Context shares size, variant and spacing with items. No local state.
 * Radix handles keyboard focus. Callers own selection and persistence.
 * No local state or refs.
 */
'use client'

import { createContext, useContext, type ComponentProps, type CSSProperties } from 'react'
import * as Primitive from '@radix-ui/react-toggle-group'
import { cn } from '@/app/_lib/utils'

type ToggleStyle = {
  variant?: 'default' | 'outline' | null
  size?: 'default' | 'sm' | 'lg' | null
}

type GroupStyle = ToggleStyle & { spacing?: number }
const ToggleGroupContext = createContext<GroupStyle>({})

type ViewProps = Omit<ComponentProps<typeof Primitive.Root>, 'type' | 'value' | 'defaultValue' | 'onValueChange'> & {
  type?: never
  label: string
  value: string
  onValueChange: (value: string) => void
}

type ToggleGroupProps = GroupStyle & (ViewProps | ComponentProps<typeof Primitive.Root>)

export function ToggleGroup({
  variant, size, spacing, className, style, children, ...props
}: ToggleGroupProps) {
  // Existing view switches keep one pressed button even if it is clicked again.
  if (props.type === undefined) {
    const { label, value, onValueChange, ...rest } = props
    props = {
      ...rest, type: 'multiple', 'aria-label': label, value: [value],
      onValueChange(values) {
        const next = values.find(item => item !== value)
        if (next) onValueChange(next)
      },
    }
  } else {
    spacing ??= 2
  }

  return (
    <Primitive.Root {...props} data-slot="toggle-group" data-spacing={spacing}
      data-variant={variant} data-size={size}
      style={{ '--toggle-spacing': spacing, ...style } as CSSProperties}
      className={cn('group/toggle-group flex data-[orientation=vertical]:flex-col',
        spacing !== undefined && 'gap-[calc(var(--spacing)*var(--toggle-spacing))]', className)}>
      <ToggleGroupContext.Provider value={{ variant, size, spacing }}>
        {children}
      </ToggleGroupContext.Provider>
    </Primitive.Root>
  )
}

export function ToggleGroupItem({
  className, variant, size, ...props
}: ComponentProps<typeof Primitive.Item> & ToggleStyle) {
  const group = useContext(ToggleGroupContext)
  const itemSize = group.size ?? size ?? 'default'
  const itemVariant = group.variant ?? variant ?? 'default'
  return (
    <Primitive.Item data-slot="toggle-group-item" data-size={itemSize}
      data-variant={itemVariant} data-spacing={group.spacing}
      className={cn(
        'cursor-pointer rounded-full border border-border px-4 py-2 max-[541px]:px-3 hover:opacity-70 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground',
        itemVariant === 'outline' && 'border-foreground/50',
        itemSize === 'sm' && 'px-2 py-1 text-sm',
        itemSize === 'lg' && 'px-5 py-3',
        group.spacing === 0 && 'rounded-none group-data-[orientation=horizontal]/toggle-group:first:rounded-l-lg group-data-[orientation=horizontal]/toggle-group:last:rounded-r-lg group-data-[orientation=vertical]/toggle-group:first:rounded-t-lg group-data-[orientation=vertical]/toggle-group:last:rounded-b-lg',
        className
      )}
      {...props} />
  )
}
