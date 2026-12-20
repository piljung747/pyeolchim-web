"use client"

import * as React from "react"
import { Switch as SwitchPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

// 잠김은 켬 모양 그대로 불투명도만 45% 로 낮추고 누를 수 없게 한다. 그림은 26 높이 그대로 두고 누르는 영역만 위아래로 넓혀 44 를 채운다
function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer relative inline-flex h-6.5 w-11 shrink-0 items-center rounded-full p-0.75 outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 before:absolute before:inset-x-0 before:-inset-y-2.25 disabled:cursor-not-allowed disabled:opacity-45 data-[state=checked]:bg-bg-brand data-[state=unchecked]:bg-border-strong",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-5 rounded-full bg-text-on-brand transition-transform data-[state=checked]:translate-x-4.5 data-[state=unchecked]:translate-x-0"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
