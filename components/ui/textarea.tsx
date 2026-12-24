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

// 글자 수가 칸 안에 있어서 상자를 바깥 div 로 옮기고, 상태 모양은 안의 textarea 상태를 has-[] 로 읽어 Textarea 와 같게 그린다
function TextareaWithLength({
  className,
  lengthText,
  ...props
}: Omit<React.ComponentProps<"textarea">, "maxLength"> & { lengthText: string }) {
  return (
    <div
      data-slot="textarea"
      className={cn(
        "flex h-40 w-full min-w-0 flex-col rounded-md border border-border-default bg-bg-page",
        "has-[textarea:focus-visible]:border-border-focus has-[textarea:focus-visible]:ring-1 has-[textarea:focus-visible]:ring-border-focus has-[textarea:focus-visible]:ring-inset",
        "has-[textarea[aria-invalid=true]]:border-text-danger",
        "has-[textarea:disabled]:cursor-not-allowed has-[textarea:disabled]:bg-bg-sunken",
        className
      )}
    >
      <textarea
        className="peer min-h-0 w-full flex-1 resize-none bg-transparent px-4 pt-3.5 text-body-15-regular text-text-primary outline-none placeholder:text-text-tertiary disabled:cursor-not-allowed disabled:text-text-disabled disabled:placeholder:text-text-disabled"
        {...props}
      />
      <span className="self-end px-4 pb-3.5 text-label-13-regular text-text-tertiary peer-disabled:text-text-disabled">
        {lengthText}
      </span>
    </div>
  )
}

export { Textarea, TextareaWithLength }
