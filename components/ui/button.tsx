import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 disabled:pointer-events-none disabled:border-bg-disabled disabled:bg-bg-disabled disabled:text-text-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-action-primary text-text-on-brand hover:bg-action-primary-hover active:bg-action-primary-pressed",
        secondary: "border border-border-strong bg-bg-page text-text-primary",
      },
      size: {
        lg: "h-12 px-5 text-label-16-semibold",
        md: "h-10 px-4 text-label-15-semibold",
        sm: "h-8 px-3 text-label-14-semibold",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
)

const styles = {
  spinner: "absolute size-4 animate-spin rounded-full border-2 border-current border-t-transparent",
  hiddenLabel: "inline-flex items-center gap-2 opacity-0",
}

// 처리 중에도 크기와 접근 가능한 이름을 지키려고 글자를 투명하게만 두고 회전 표시를 겹친다
function Button({
  className,
  variant = "primary",
  size = "md",
  asChild = false,
  isPending = false,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    isPending?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || isPending}
      aria-busy={isPending || undefined}
      {...props}
    >
      {isPending ? (
        <>
          <span className={styles.hiddenLabel}>{children}</span>
          <span className={styles.spinner} aria-hidden="true" />
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
