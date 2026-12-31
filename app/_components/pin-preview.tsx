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

  if (!src || failed) return <div data-slot="pin-placeholder" className="placeholder grid aspect-[1.15] w-full place-items-center rounded-md bg-[#f0efe9] p-[10%] font-[Georgia,serif] text-[clamp(20px,2vw,30px)] leading-[1.18] tracking-[-.04em] wrap-anywhere opacity-30">{title}</div>

  const image = <img data-slot="pin-preview" className="block aspect-[1.15] w-full rounded-md bg-[#f0efe9] object-contain" src={src} alt={title} onError={() => setFailed(true)} />
  return onEnlarge
    ? <Button data-slot="enlarge-pin" variant="secondary" className="enlarge-pin" aria-label={'Enlarge ' + title}
        onClick={event => onEnlarge(event.currentTarget)}>{image}</Button>
    : image
}
