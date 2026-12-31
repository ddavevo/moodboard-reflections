/**
 * Textarea — pin and group reflection answers.
 * Forwards native props, refs and events to the underlying textarea.
 * Callers own values, validation and saves. No local state or refs.
 */
import * as React from "react"
import { cn } from "@/app/_lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "block w-full resize-y rounded-field border border-answer bg-surface p-2.5 disabled:cursor-not-allowed",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
