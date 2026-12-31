/**
 * Mark — shared group symbol.
 *
 * Receives the group's numeric icon and renders its shape, color and accessible name.
 * Used by sorting controls, the binder, takeaway panel and reflection summary.
 * No state, refs, callbacks or saves.
 */
import type { CSSProperties } from 'react'
import { colors, forms, iconName } from '../_lib/sorting/icons'

export function Mark({icon}:{icon:number}){
  return <i data-slot="group-mark" className="mark" data-shape={forms[icon % 8]} role="img" aria-label={iconName(icon)}
    style={{'--tone':colors[icon>>3]} as CSSProperties}/>
}
