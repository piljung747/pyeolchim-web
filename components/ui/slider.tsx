"use client"

import * as React from "react"
import { Slider as SliderPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

// 이름은 role="slider" 를 가진 손잡이에 있어야 보조 기술이 읽으므로 aria-label 을 Root 가 아니라 Thumb 에 준다
function Slider({ className, "aria-label": ariaLabel, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn("relative flex h-5 w-full touch-none items-center select-none before:absolute before:inset-x-0 before:-inset-y-3 data-[disabled]:opacity-45", className)}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative h-1 w-full grow overflow-hidden rounded-xs bg-border-default"
      >
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-bg-brand" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="slider-thumb"
        aria-label={ariaLabel}
        className="block size-5 shrink-0 rounded-full border-2 border-bg-brand bg-text-on-brand outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2"
      />
    </SliderPrimitive.Root>
  )
}

export { Slider }
