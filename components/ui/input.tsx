import * as React from "react"

import { cn } from "@/lib/utils"

// 포커스 테두리 2px 는 안쪽 ring 1px 를 더해 그린다 — 테두리 두께를 바꾸면 글자가 1px 밀린다
const inputBoxClassName =
  "h-12 w-full min-w-0 rounded-md border border-border-strong bg-bg-page px-4 text-label-16-regular text-text-primary"

function Input({
  className,
  type,
  unit,
  prefixText,
  ...props
}: React.ComponentProps<"input"> & { unit?: string; prefixText?: string }) {
  if (unit === undefined && prefixText === undefined) {
    return (
      <input
        type={type}
        data-slot="input"
        className={cn(
          inputBoxClassName,
          "outline-none placeholder:text-text-tertiary",
          "focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus focus-visible:ring-inset",
          "aria-invalid:border-text-danger",
          "disabled:cursor-not-allowed disabled:border-border-default disabled:bg-bg-sunken disabled:text-text-disabled disabled:placeholder:text-text-disabled",
          className
        )}
        {...props}
      />
    )
  }
  // 단위와 앞 글은 입력값이 아니라서 칸 상자를 바깥 div 로 옮기고, 상태 모양은 안의 input 상태를 has-[] 로 읽어 같게 그린다
  return (
    <div
      data-slot="input"
      className={cn(
        inputBoxClassName,
        "group/input flex items-center",
        prefixText === undefined ? "gap-2" : "gap-1",
        "has-[input:focus-visible]:border-border-focus has-[input:focus-visible]:ring-1 has-[input:focus-visible]:ring-border-focus has-[input:focus-visible]:ring-inset",
        "has-[input[aria-invalid=true]]:border-text-danger",
        "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:border-border-default has-[input:disabled]:bg-bg-sunken",
        className
      )}
    >
      {prefixText !== undefined && (
        <span
          className={cn(
            "shrink-0 group-has-[input:disabled]/input:text-text-disabled",
            !props.value && "text-text-tertiary"
          )}
        >
          {prefixText}
        </span>
      )}
      <input
        type={type}
        className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-text-tertiary disabled:cursor-not-allowed disabled:text-text-disabled disabled:placeholder:text-text-disabled"
        {...props}
      />
      {unit !== undefined && <span className="shrink-0 text-label-16-regular text-text-secondary">{unit}</span>}
    </div>
  )
}

export { Input }
