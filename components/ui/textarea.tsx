import * as React from "react"

import { cn } from "@/lib/utils"

// 상태 모양은 Input 과 같다. 포커스 테두리 2px 는 안쪽 ring 1px 를 더해 그린다
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "h-35 w-full min-w-0 resize-none rounded-md border border-border-strong bg-bg-page px-4 py-3.5 text-label-16-regular text-text-primary outline-none placeholder:text-text-tertiary",
        "focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus focus-visible:ring-inset",
        "aria-invalid:border-text-danger",
        "disabled:cursor-not-allowed disabled:border-border-default disabled:bg-bg-sunken disabled:text-text-disabled disabled:placeholder:text-text-disabled",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
