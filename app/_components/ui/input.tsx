/**
 * Input — date, group name, search and concept fields.
 * Forwards native props, refs and events to the underlying input.
 * Callers own values, validation and saves. No local state or refs.
 */
import * as React from "react"
import { cn } from "@/app/_lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "min-w-0 rounded-md border border-border bg-transparent px-control-x py-control text-sm leading-body disabled:cursor-not-allowed",
        className
      )}
      {...props}
    />
  )
}

export { Input }
