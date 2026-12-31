/**
 * PinPreview — Pin image
 *
 * Shows a text placeholder if an image is missing or fails to load.
 *
 * Receives:
 * - src: PinPreview URL from the pin, or null.
 * - title: Text from the caller for the image description and placeholder.
 * - onEnlarge: Optional callback with the button to refocus after a closeup.
 *
 * Manages:
 * - failed remembers a load error for this mounted preview.
 *
 * Sends out:
 * - Renders an image or its title.
 *
 * Used by:
 * - WeeklyBoard, PrioritizeGroups, PrioritizePins, ReflectFields, ReflectionPanel, ReflectionSummary and ReflectionRows
 */
'use client'
import { Button } from '@/app/_components/ui/button'
import { useState } from 'react'

export function PinPreview({ src, title, onEnlarge }: {
  src: string | null
  title: string
  onEnlarge?: (button: HTMLButtonElement) => void
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) return <div className="placeholder opacity-30">{title}</div>

  const image = <img src={src} alt={title} onError={() => setFailed(true)} />
  return onEnlarge
    ? <Button variant="secondary" className="enlarge-pin" aria-label={'Enlarge ' + title}
        onClick={event => onEnlarge(event.currentTarget)}>{image}</Button>
    : image
}
