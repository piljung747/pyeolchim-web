import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva("inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full", {
  variants: {
    variant: {
      outline: "border border-border-default bg-bg-page px-2.5 py-0.75 text-label-14-semibold text-text-secondary",
    },
  },
  defaultVariants: {
    variant: "outline",
  },
})

function Badge({ className, variant = "outline", ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" data-variant={variant} className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
