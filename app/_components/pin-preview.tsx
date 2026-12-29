/**
 * PinPreview — Pin image
 *
 * Shows a text placeholder if an image is missing or fails to load.
 *
 * Receives:
 * - src: PinPreview URL from the pin, or null.
 * - title: Text from the caller for the image description and placeholder.
 *
 * Manages:
 * - failed remembers a load error for this mounted preview.
 *
 * Sends out:
 * - Renders an image or its title.
 *
 * Used by:
 * - WeeklyBoard, PrioritizeGroups, PrioritizePins, ReflectFields, ReflectionPanel and ReflectionSummary
 */
'use client'
import { useState } from 'react'

export function PinPreview({src, title}: {src: string | null, title: string}) {
  const [failed, setFailed] = useState(false)

  return (
    src && !failed
    ? <img src={src} alt={title} onError={() => setFailed(true)} />
    : <div className="placeholder opacity-30">
        {title}
      </div>
  );
}
