// Show a fallback when an imported pin has no usable preview.
'use client'
import { useState } from 'react'

export function Preview({src, title}: {src: string | null, title: string}) {
  const [failed, setFailed] = useState(false)

  return (
    src && !failed
    ? <img src={src} alt={title} onError={() => setFailed(true)} />
    : <div className="placeholder opacity-30">
        {title}
      </div>
  );
}
