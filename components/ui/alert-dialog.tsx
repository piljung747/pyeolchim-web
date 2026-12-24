"use client"

import * as React from "react"
import { AlertDialog as AlertDialogPrimitive } from "radix-ui"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type AlertDialogVariant = "default" | "titled"

const AlertDialogVariantContext = React.createContext<AlertDialogVariant>("default")

const ALERT_DIALOG_VARIANT = {
  default: {
    content: "gap-6 pt-8",
    header: "",
    title: "text-center text-body-17-medium text-text-primary",
    description: "text-center text-body-17-medium text-text-primary",
    footer: "",
  },
  titled: {
    content: "gap-2 pt-7",
    header: "gap-2",
    title: "text-left text-heading-20-bold text-text-primary",
    description: "text-left text-label-15-regular text-text-secondary",
    footer: "pt-4",
  },
} as const satisfies Record<AlertDialogVariant, Record<string, string>>

function AlertDialog(props: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogPortal(props: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn("fixed inset-0 z-50 bg-text-primary/45", className)}
      {...props}
    />
  )
}

// 세로 위치는 Figma 알럿 프레임의 비율(높이 1117 에서 위쪽 끝 362)이고 가운데 정렬이 아니다(2026-12-20 요청자 결정).
// 남은 높이(755/1117)를 넘으면 상자 안에서 스크롤해 낮은 화면에서도 잘리지 않는다
function AlertDialogContent({
  className,
  variant = "default",
  overlayClassName,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content> & {
  variant?: AlertDialogVariant
  overlayClassName?: string
}) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay className={overlayClassName} />
      <AlertDialogVariantContext value={variant}>
        <AlertDialogPrimitive.Content
          data-slot="alert-dialog-content"
          data-variant={variant}
          className={cn(
            "fixed top-[calc(100dvh*362/1117)] left-1/2 z-50 flex max-h-[calc(100dvh*755/1117)] w-100 -translate-x-1/2 flex-col overflow-y-auto rounded-2xl bg-bg-page px-6 pb-6 outline-none",
            ALERT_DIALOG_VARIANT[variant].content,
            className
          )}
          {...props}
        />
      </AlertDialogVariantContext>
    </AlertDialogPortal>
  )
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  const variant = React.useContext(AlertDialogVariantContext)
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col", ALERT_DIALOG_VARIANT[variant].header, className)}
      {...props}
    />
  )
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  const variant = React.useContext(AlertDialogVariantContext)
  return (
    <div data-slot="alert-dialog-footer" className={cn("flex gap-2", ALERT_DIALOG_VARIANT[variant].footer, className)} {...props} />
  )
}

function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  const variant = React.useContext(AlertDialogVariantContext)
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(ALERT_DIALOG_VARIANT[variant].title, className)}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  const variant = React.useContext(AlertDialogVariantContext)
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(ALERT_DIALOG_VARIANT[variant].description, className)}
      {...props}
    />
  )
}

function AlertDialogCancel({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Cancel>) {
  return (
    <AlertDialogPrimitive.Cancel
      data-slot="alert-dialog-cancel"
      className={cn(buttonVariants({ variant: "secondary", size: "lg" }), className)}
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
}
