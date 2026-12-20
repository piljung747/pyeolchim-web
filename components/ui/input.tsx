import * as React from "react"

import { cn } from "@/lib/utils"

// 포커스 테두리 2px 는 안쪽 ring 1px 를 더해 그린다 — 테두리 두께를 바꾸면 글자가 1px 밀린다
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-md border border-border-strong bg-bg-page px-4 text-label-16-regular text-text-primary outline-none placeholder:text-text-tertiary",
        "focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus focus-visible:ring-inset",
        "aria-invalid:border-text-danger",
        "disabled:cursor-not-allowed disabled:border-border-default disabled:bg-bg-sunken disabled:text-text-disabled disabled:placeholder:text-text-disabled",
        className
      )}
      {...props}
    />
  )
}

export { Input }
