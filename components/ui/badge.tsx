import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva("inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full", {
  variants: {
    variant: {
      outline: "border border-border-default bg-bg-page px-2.5 py-0.5 text-label-14-semibold text-text-secondary",
      brand:
        "gap-0.5 bg-bg-brand-subtle px-2 py-0.5 text-caption-12-semibold text-text-brand has-[>img]:pl-1.5 has-[>svg]:pl-1.5",
      neutral: "bg-bg-table-header px-2 py-0.5 text-caption-12-semibold text-text-secondary",
      subtle: "bg-bg-subtle px-2.5 py-0.75 text-label-14-semibold text-text-secondary",
      muted: "bg-bg-muted px-2.5 py-0.75 text-label-14-semibold text-text-tertiary",
      accentSubtle: "bg-bg-accent-subtle px-2.5 py-0.75 text-label-14-semibold text-text-accent",
      brandSubtle: "bg-bg-brand-subtle px-2.5 py-0.75 text-label-14-semibold text-text-brand",
      accent: "gap-0.75 bg-bg-accent-subtle px-2 py-0.5 text-caption-12-semibold text-text-accent",
      accentPoint: "bg-accent-point px-2.5 py-0.75 text-label-14-semibold text-text-on-brand",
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
