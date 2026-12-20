"use client"

import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"

import { CheckIcon } from "@/components/common/icons/check-icon"
import { cn } from "@/lib/utils"

// 1.5px 테두리는 DPR 1 에서 1px 로 깎이므로 1px 테두리 안쪽에 0.5px 그림자를 더해 두께를 맞춘다
function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer size-5 shrink-0 rounded-sm border border-border-strong bg-bg-page shadow-[inset_0_0_0_0.5px_var(--border-strong)] outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 disabled:cursor-not-allowed data-[state=checked]:border-bg-brand data-[state=checked]:bg-bg-brand data-[state=checked]:text-text-on-brand data-[state=checked]:shadow-none",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current"
      >
        <CheckIcon />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
